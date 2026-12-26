// 共用的畫圖小工具
import { box, ell, poly } from './pen.mjs';
const p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, e = (cx, cy, rx, ry, f, rot = 0, x = '') => p(ell(cx, cy, rx, ry, rot), f, x), c = (x, y, r, f, a) => e(x, y, r, r, f, 0, a), r = (x, y, w, h, q, f, a) => p(box(x, y, w, h, q), f, a), g = (pts, q, f, a) => p(poly(pts, q), f, a);
const l = (d, col, w, a = '') => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${a}/>`;
const K = '#2c3347', W = '#ffffff', T = '#45bdb8', TD = '#2f9ba0', TL = '#a5ebdf', O = '#ff9d42', CR = '#fff0c4', PK = '#ff9aa8', SH = 'opacity=".2"', V = '#c3b0f5', VD = '#7a5fc4', VL = '#ddd1fb', SKY = '#eef1fa';
const both = (f) => f(1) + f(-1), at = (x, s) => 80 + (x - 80) * s; // 左右對稱
const ground = (rx = 44, y = 147) => e(80, y, rx, 6, '#0a2f4a', 0, SH);
const spikes = (y, s = 1, x = 0) => g([[68 + x, y + 6], [80 + x, y - 22 * s], [92 + x, y + 6]], 4, O) + g([[42 + x, y + 16], [40 + x, y - 9 * s], [62 + x, y + 5]], 4, O) + g([[118 + x, y + 16], [120 + x, y - 9 * s], [98 + x, y + 5]], 4, O);
const cheeks = (dx, y, q = 8, a = 0.85) => both((s) => e(at(80 + dx, s), y, q, q * 0.66, PK, 0, `opacity="${a}"`));
/** 島：水、沙、紫色地面。y 是地面高度。 */
const isle = (y = 118, rx = 66, h = 9) => e(80, y + h + 9, rx + 10, 20, '#2f93bd') + e(80, y + h + 7, rx + 5, 17.6, '#8fdbe8') + e(80, y + h + 3, rx + 1, 16.6, '#f8e2ab') + e(80, y + h * 0.7, rx - 3, 15.4, VD) + e(80, y, rx - 3, 15, V) + e(75, y - 1.5, rx - 18, 10, VL);
const dome = (x, y, w, h, wall = 24) => p(`M${x - w} ${y}V${y - wall}C${x - w} ${y - wall - h * 1.3} ${x + w} ${y - wall - h * 1.3} ${x + w} ${y - wall}V${y}Z`, SKY) + p(`M${x + w * 0.45} ${y}V${y - wall - h * 0.84}C${x + w * 0.85} ${y - wall - h * 0.6} ${x + w} ${y - wall - h * 0.3} ${x + w} ${y - wall}V${y}Z`, '#d3daec') + p(`M${x - w} ${y - wall + 1}H${x + w}V${y - wall + 6}H${x - w}Z`, VD);
const scope = (x, y, rot, s = 1) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${r(-6, -6.5, 34, 13, 2, '#ffcf3f')}${r(-6, 0, 34, 6.5, 2, '#dc9d17')}${r(25, -8.6, 6, 17, 1.6, '#3a2c74')}</g>`;
const planet = (x, y, s = 1, face = '') => `<g transform="translate(${x} ${y}) scale(${s})">${c(0, 0, 13, '#ff9c5b')}${p('M6 -11.5A13 13 0 0 1 -9 9.4C2 10 10 0 6 -11.5Z', '#e07336')}${face}${l('M-12.6 -4C-20 2 -21 7 -18 8.6C-13 11 0 5 10 -1S24 -13 21.6 -15.6C20 -17 16 -16 11.6 -14', '#fff3c4', 3)}</g>`;
const star = (x, y, s = 1, f = '#fff3c4') => p(`M${x} ${y - 7 * s}Q${x + s} ${y - s} ${x + 7 * s} ${y}Q${x + s} ${y + s} ${x} ${y + 7 * s}Q${x - s} ${y + s} ${x - 7 * s} ${y}Q${x - s} ${y - s} ${x} ${y - 7 * s}Z`, f);
const leaf = (x, y, rot, s = 1) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${p('M0 0C-7 -4 -8 -13 0 -20C8 -13 7 -4 0 0Z', '#63bd55')}${p('M0 0C7 -4 8 -13 0 -20Z', '#46a24b')}</g>`;
const bamboo = (x, y, rot, len = 50, s = 1) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${l(`M0 0V${-len}`, '#7ccf6a', 7)}${[0.3, 0.65].map((t) => l(`M-3.4 ${-len * t}H3.4`, '#46a24b', 2)).join('')}${leaf(-1, -len + 2, -34)}${leaf(1, -len + 2, 30)}</g>`;
const chick = (x, y, s = 1, asleep) => `<g transform="translate(${x} ${y}) scale(${s})">${e(0, 0, 11, 9, '#ffd24a')}${p('M10 -2L17 -7L14 3Z', '#ffd24a')}${c(-6, -8, 7, '#ffd24a')}${p('M-12.4 -9L-18 -7L-12.4 -5Z', '#ff8a2a')}${asleep ? l('M-9.6 -9Q-8 -7.4 -6.4 -9', K, 1.6) : c(-8, -9.4, 1.4, K)}${e(3, 0, 5.4, 4, '#f0b323', -14)}</g>`;


export { p, e, c, r, g, l, K, W, T, TD, TL, O, CR, PK, V, VD, VL, SKY, both, at, ground, spikes, cheeks, isle, dome, scope, planet, star, leaf, bamboo, chick };
