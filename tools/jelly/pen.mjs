// 三種畫法的「筆」：同一個形狀，clay 捏成黏土、book 畫成繪本、sticker 做成貼紙。
// 座標一律絕對座標（M L C Q Z），才算得出大小。
const K = 0.5522848;
export const ell = (cx, cy, rx, ry = rx, rot = 0) => {
  const a = (rot * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), p = (x, y) => `${+(cx + x * c - y * s).toFixed(2)} ${+(cy + x * s + y * c).toFixed(2)}`;
  return `M${p(-rx, 0)}C${p(-rx, -ry * K)} ${p(-rx * K, -ry)} ${p(0, -ry)}C${p(rx * K, -ry)} ${p(rx, -ry * K)} ${p(rx, 0)}C${p(rx, ry * K)} ${p(rx * K, ry)} ${p(0, ry)}C${p(-rx * K, ry)} ${p(-rx, ry * K)} ${p(-rx, 0)}Z`;
};
export const box = (x, y, w, h, r = 4) => { r = Math.min(r, w / 2, h / 2); const q = r * (1 - K); return `M${x + r} ${y}L${x + w - r} ${y}C${x + w - q} ${y} ${x + w} ${y + q} ${x + w} ${y + r}L${x + w} ${y + h - r}C${x + w} ${y + h - q} ${x + w - q} ${y + h} ${x + w - r} ${y + h}L${x + r} ${y + h}C${x + q} ${y + h} ${x} ${y + h - q} ${x} ${y + h - r}L${x} ${y + r}C${x} ${y + q} ${x + q} ${y} ${x + r} ${y}Z`; };
/** 圓角多邊形：[[x,y],…]，r 圓角。 */
export const poly = (pts, r = 4) => pts.map((p, i) => {
  const a = pts.at(i - 1), b = pts[(i + 1) % pts.length], to = (q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(r, d / 2) / d; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t].map((v) => +v.toFixed(2)).join(' '); };
  return `${i ? 'L' : 'M'}${to(a)}Q${p.join(' ')} ${to(b)}`;
}).join('') + 'Z';
/** 穿過這些點的平滑封閉線。 */
export const blob = (pts, t = 0.5) => { const n = pts.length, g = (i) => pts[(i + n) % n]; let d = `M${g(0).join(' ')}`; for (let i = 0; i < n; i++) { const [a, b, c, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; const k = t / 3 * 2; d += `C${(b[0] + (c[0] - a[0]) * k / 2).toFixed(1)} ${(b[1] + (c[1] - a[1]) * k / 2).toFixed(1)} ${(c[0] - (e[0] - b[0]) * k / 2).toFixed(1)} ${(c[1] - (e[1] - b[1]) * k / 2).toFixed(1)} ${c.join(' ')}`; } return d + 'Z'; };

const rgb = (h) => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map((c) => c + c).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
export const mix = (a, b, t) => { const [x, y] = [rgb(a), rgb(b)]; return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const lum = (h) => { const [r, g, b] = rgb(h); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };
const boxOf = (d) => { const n = d.match(/-?\d*\.?\d+/g).map(Number), xs = n.filter((_, i) => i % 2 === 0), ys = n.filter((_, i) => i % 2); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };

export const INK = '#2a2140';
let st = 'clay', k = 4, uid = 0;
/** 開始用某一種畫法；scale 是輸出放大幾倍（打光的強度跟著算）。 */
export const use = (style, scale) => { st = style; k = scale; };
export const now = () => st;
const SIZES = [0.7, 1.1, 1.8, 2.8, 4.2, 6.5, 9.5];

export function defs() {
  const lamp = '<feDistantLight azimuth="235" elevation="52"/>';
  const clay = SIZES.map((r, i) => `<filter id="c${i}" x="-30%" y="-30%" width="160%" height="170%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="${0.16 / k}" numOctaves="2" seed="${i + 3}" result="n"/><feColorMatrix in="n" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .9 0 0 0 0" result="na"/>
<feGaussianBlur in="SourceAlpha" stdDeviation="${r}" result="b0"/><feComposite in="b0" in2="na" operator="arithmetic" k1="0.055" k2="0.97" result="b"/>
<feDiffuseLighting in="b" surfaceScale="${(r * k * 1.7).toFixed(1)}" diffuseConstant="1.12" lighting-color="#fff" result="d0">${lamp}</feDiffuseLighting><feGaussianBlur in="d0" stdDeviation="${r * 0.22}" result="d"/>
<feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1=".62" k2=".48" k3=".05" k4="-.03" result="lit0"/><feComposite in="lit0" in2="SourceAlpha" operator="in" result="lit"/>
<feSpecularLighting in="b" surfaceScale="${(r * k * 1.7).toFixed(1)}" specularConstant=".26" specularExponent="11" lighting-color="#fff" result="s0">${lamp}</feSpecularLighting><feGaussianBlur in="s0" stdDeviation="${r * 0.3}" result="s1"/><feComposite in="s1" in2="SourceAlpha" operator="in" result="s"/>
<feGaussianBlur in="SourceAlpha" stdDeviation="${Math.min(3, r * 0.7 + 0.5)}" result="o0"/><feOffset in="o0" dx="${Math.min(1.6, r * 0.35)}" dy="${Math.min(3, r * 0.6 + 0.4)}" result="o1"/><feFlood flood-color="#3a1d50" flood-opacity=".3"/><feComposite in2="o1" operator="in" result="o"/>
<feMerge><feMergeNode in="o"/><feMergeNode in="lit"/><feMergeNode in="s"/></feMerge></filter>`).join('');
  const book = `<filter id="wash" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="${0.09 / k * 1.6}" numOctaves="2" seed="4" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="${2.4}" xChannelSelector="R" yChannelSelector="G" result="g"/>
<feTurbulence type="fractalNoise" baseFrequency="${0.055 / k * 1.8}" numOctaves="4" seed="9" result="p"/><feColorMatrix in="p" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 2.6 0 0 0 -1.02" result="pw"/><feComposite in="pw" in2="g" operator="in" result="pool0"/><feComponentTransfer in="pool0" result="pool"><feFuncA type="linear" slope=".5"/></feComponentTransfer>
<feTurbulence type="fractalNoise" baseFrequency="${3.4 / k}" numOctaves="2" seed="2" result="t"/><feColorMatrix in="t" values="0 0 0 0 1 0 0 0 0 .98 0 0 0 0 .92 0 5 0 0 -2.9" result="tw"/><feComposite in="tw" in2="g" operator="in" result="grain0"/><feComponentTransfer in="grain0" result="grain"><feFuncA type="linear" slope=".2"/></feComponentTransfer>
<feColorMatrix in="g" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="ga"/><feGaussianBlur in="ga" stdDeviation="1.5" result="gb"/><feComposite in="ga" in2="gb" operator="arithmetic" k2="1" k3="-1" result="rim0"/><feColorMatrix in="rim0" values="0 0 0 0 .25 0 0 0 0 .14 0 0 0 0 .2 0 0 0 .75 0" result="rim"/>
<feMerge><feMergeNode in="g"/><feMergeNode in="pool"/><feMergeNode in="rim"/><feMergeNode in="grain"/></feMerge></filter>
<filter id="pencil" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="${0.11 / k * 1.7}" numOctaves="2" seed="7" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="2.2" xChannelSelector="G" yChannelSelector="R" result="g"/><feTurbulence type="fractalNoise" baseFrequency="${2.6 / k}" numOctaves="2" seed="5" result="t"/><feColorMatrix in="t" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 5 0 0 -1.35" result="m"/><feComposite in="g" in2="m" operator="in"/></filter>`;
  const cut = `<filter id="cut" x="-10%" y="-10%" width="120%" height="124%"><feMorphology in="SourceAlpha" operator="dilate" radius="3.2" result="m0"/><feGaussianBlur in="m0" stdDeviation=".8" result="m1"/><feComponentTransfer in="m1" result="m"><feFuncA type="linear" slope="6" intercept="-2.4"/></feComponentTransfer><feFlood flood-color="#fff"/><feComposite in2="m" operator="in" result="w"/><feOffset in="m" dy="3" result="s1"/><feGaussianBlur in="s1" stdDeviation="1.8" result="s2"/><feFlood flood-color="#06264a" flood-opacity=".45"/><feComposite in2="s2" operator="in" result="s"/><feMerge><feMergeNode in="s"/><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter><filter id="soft" x="-40%" y="-80%" width="180%" height="260%"><feGaussianBlur stdDeviation="3.4"/></filter>`;
  return `<defs>${clay}${book}${cut}</defs>`;
}

/** 一塊形狀。o.w 描邊粗細、o.z 黏土鼓起的程度（0 到 6）、o.flat 不加陰影、o.line 不要描邊。 */
export function P(d, fill, o = {}) {
  const [x0, y0, x1, y1] = boxOf(d), size = Math.min(x1 - x0, y1 - y0);
  if (st === 'clay') { const want = size * 0.13, z = o.z ?? SIZES.reduce((b, r, i) => (Math.abs(r - want) < Math.abs(SIZES[b] - want) ? i : b), 0); return `<path d="${d}" fill="${fill}" filter="url(#c${z})"/>`; }
  const id = 'q' + uid++, off = Math.min(7, Math.max(0.8, size * 0.1)), dark = st === 'book' ? mix(fill, '#5a3b6a', lum(fill) > 0.85 ? 0.2 : 0.26) : mix(fill, '#3b2a7a', lum(fill) > 0.85 ? 0.2 : 0.3), shade = o.flat || size < 5 ? '' : dark;
  const body = shade ? `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${shade}"/><g clip-path="url(#${id})"><path d="${d}" fill="${fill}" stroke="${fill}" stroke-width="${off * 0.5}" transform="translate(${-off} ${-off * 0.8})"/></g>` : `<path d="${d}" fill="${fill}"/>`;
  if (st === 'book') { const hatch = shade && size > 14 ? `<mask id="m${id}"><rect x="${x0 - 5}" y="${y0 - 5}" width="${x1 - x0 + 10}" height="${y1 - y0 + 10}" fill="#fff"/><path d="${d}" transform="translate(${-off * 2.4} ${-off * 1.8})" fill="#000"/></mask><g clip-path="url(#${id})"><g mask="url(#m${id})" filter="url(#pencil)"><path d="${Array.from({ length: Math.ceil((x1 - x0 + y1 - y0) / 3.4) }, (_, i) => `M${(x0 + i * 3.4).toFixed(1)} ${y0}L${(x0 + i * 3.4 - (y1 - y0)).toFixed(1)} ${y1}`).join('')}" stroke="${mix(fill, '#3a2350', 0.5)}" stroke-width="1" opacity=".55" fill="none"/></g></g>` : '';
    return `<g filter="url(#wash)">${body}</g>${hatch}${o.line === false ? '' : `<path d="${d}" fill="none" stroke="${mix(fill, '#3a2350', 0.62)}" stroke-width="${o.w ?? Math.min(1.9, 0.9 + size * 0.02)}" stroke-linejoin="round" filter="url(#pencil)"/>`}`; }
  return `${body}${o.line === false ? '' : `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${o.w ?? Math.min(3.4, 1.7 + size * 0.04)}" stroke-linejoin="round"/>`}`;
}
export const E = (cx, cy, rx, ry, fill, o = {}) => P(ell(cx, cy, rx, ry, o.rot), fill, o);
export const R = (x, y, w, h, r, fill, o) => P(box(x, y, w, h, r), fill, o);
export const G = (pts, r, fill, o) => P(poly(pts, r), fill, o);
/** 一條線（尾巴、樹幹、嘴巴）。o.tube：有粗細的東西，貼紙要描邊。 */
export function L(d, color, w, o = {}) {
  const [a, b, c, e] = boxOf(d), room = `<path d="M${a - 20} ${b - 20}L${c + 20} ${e + 20}" fill="none"/>`, F = (inner, f) => `<g filter="url(#${f})">${room}${inner}</g>`;
  const at = `fill="none" stroke-linecap="round" stroke-linejoin="round"`;
  if (st === 'clay') return F(`<path d="${d}" ${at} stroke="${color}" stroke-width="${w}"/>`, `c${o.z ?? (w > 9 ? 3 : w > 5 ? 2 : w > 3 ? 1 : 0)}`);
  if (st === 'book') return o.tube ? F(`<path d="${d}" ${at} stroke="${mix(color, '#3a2350', 0.6)}" stroke-width="${w + 1.6}"/>`, 'pencil') + F(`<path d="${d}" ${at} stroke="${color}" stroke-width="${w}"/>`, 'wash') : F(`<path d="${d}" ${at} stroke="${color}" stroke-width="${w}"/>`, 'pencil');
  return o.tube ? `<path d="${d}" ${at} stroke="${INK}" stroke-width="${w + 5}"/><path d="${d}" ${at} stroke="${color}" stroke-width="${w}"/>` : `<path d="${d}" ${at} stroke="${color}" stroke-width="${w}"/>`;
}
/** 眼睛、腮紅、嘴：三種畫法差最多的地方。 */
export function eye(x, y, r, side = 1) {
  if (st === 'clay') return `<circle cx="${x}" cy="${y}" r="${r * 0.86}" fill="#231b33" filter="url(#c0)"/><circle cx="${x - r * 0.28}" cy="${y - r * 0.34}" r="${r * 0.27}" fill="#fff"/>`;
  if (st === 'book') return `<ellipse cx="${x}" cy="${y}" rx="${r * 0.52}" ry="${r * 0.66}" fill="#35223f"/><circle cx="${x - r * 0.16}" cy="${y - r * 0.24}" r="${r * 0.15}" fill="#fff"/><path d="M${x - r * 0.7} ${y - r * 1.75}Q${x} ${y - r * 2.2} ${x + r * 0.7} ${y - r * 1.75}" fill="none" stroke="#5b3f5c" stroke-width="1.5" stroke-linecap="round" filter="url(#pencil)"/>`;
  return `<ellipse cx="${x}" cy="${y}" rx="${r * 1.12}" ry="${r * 1.32}" fill="${INK}"/><path d="M${x - r * 0.8} ${y + r * 0.45}Q${x} ${y + r * 1.5} ${x + r * 0.8} ${y + r * 0.45}Q${x} ${y + r * 0.95} ${x - r * 0.8} ${y + r * 0.45}Z" fill="#7b5cff"/><ellipse cx="${x - r * 0.32}" cy="${y - r * 0.48}" rx="${r * 0.46}" ry="${r * 0.54}" fill="#fff"/><circle cx="${x + r * 0.42}" cy="${y + r * 0.3}" r="${r * 0.22}" fill="#fff"/>`;
}
export function cheek(x, y, r = 6, c = '#ff8f9c') {
  if (st === 'clay') return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.68}" fill="${c}" opacity=".62" filter="url(#soft2)"/>`;
  if (st === 'book') return `<ellipse cx="${x}" cy="${y}" rx="${r * 1.15}" ry="${r * 0.8}" fill="${c}" opacity=".6" filter="url(#pencil)"/>`;
  return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.66}" fill="${c}"/><path d="M${x - r * 0.4} ${y - 1.6}L${x - r * 0.62} ${y + 1.6}M${x + r * 0.3} ${y - 1.6}L${x + r * 0.08} ${y + 1.6}" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>`;
}
export const smile = (x, y, w = 8, c = '#2a2140') => st === 'sticker'
  ? `<path d="M${x - w} ${y - 1}Q${x} ${y + w * 1.7} ${x + w} ${y - 1}Q${x} ${y + 1.6} ${x - w} ${y - 1}Z" fill="#b3263f" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M${x - w * 0.42} ${y + w * 0.56}Q${x} ${y + w * 0.2} ${x + w * 0.42} ${y + w * 0.56}Q${x} ${y + w * 0.98} ${x - w * 0.42} ${y + w * 0.56}Z" fill="#ff8f9c"/>`
  : L(`M${x - w * 0.8} ${y}Q${x} ${y + w * 0.95} ${x + w * 0.8} ${y}`, c, st === 'clay' ? 2.3 : 1.9, { z: 0 });
/** 地上的影子。 */
export const shadow = (x, y, rx, ry = rx * 0.22) => st === 'clay' ? `<ellipse cx="${x + 3}" cy="${y}" rx="${rx}" ry="${ry}" fill="#17304a" opacity=".42" filter="url(#soft)"/>` : st === 'book' ? `<ellipse cx="${x + 3}" cy="${y}" rx="${rx}" ry="${ry * 0.9}" fill="#3c5a4a" opacity=".38" filter="url(#pencil)"/>` : '';
/** 整張圖：貼紙要在最外面加白邊。 */
export const sheet = (w, h, inner, { cut = true, pad = 0 } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${(w + pad * 2) * k}" height="${(h + pad * 2) * k}" viewBox="${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}">${defs()}<filter id="soft2"><feGaussianBlur stdDeviation="1.1"/></filter>${st === 'sticker' && cut ? `<g filter="url(#cut)">${inner}</g>` : inner}</svg>`;
