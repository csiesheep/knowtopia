// 打在島上的浪：一座島四張，疊在島的下面和上面，各自移動（src/site/motion.css 的「浪打到島」）。
// 島是扁的橢圓：中心 (cx, cy)、沙灘的半徑 (rx, ry)。角度 90 是正前方，180 是左邊；浪從左邊來。u 是大小的單位。
import { W, c, p } from './lib.mjs';

const dice = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const at = ({ cx, cy, rx, ry }, deg, out = 0) => { const a = deg / 57.2958; return [cx + (rx + out) * Math.cos(a), cy + (ry + out * 0.72) * Math.sin(a)]; };
const xy = (q) => q.map((v) => v.toFixed(1)).join(' ');
const thin = (t) => Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) ** 0.5; // 兩頭收細，中間 1
/** 沿著島的前緣，從 a 度走到 b 度，一瓣一瓣的泡沫邊。into：往沙灘伸進去多少；deep：每一瓣多深。 */
function frill(o, a, b, n, into, deep, seed) {
  const rnd = dice(seed), step = (b - a) / n, taper = (i) => thin(i / n); let d = '';
  for (let i = 0; i < n; i++) { const w = 0.7 + rnd() * 0.6, end = at(o, a + step * (i + 1), -into * taper(i + 1)); d += `${i ? '' : `${xy(at(o, a, 0))}`}Q${xy(at(o, a + step * (i + 0.5), -(into + deep * w * 2) * taper(i + 0.5)))} ${xy(end)}`; }
  return d;
}
/** 倒著走回來的一條平滑的邊。 */
const back = (o, a, b, out, n = 48) => Array.from({ length: n + 1 }, (_, i) => 'L' + xy(at(o, b + ((a - b) * i) / n, out * thin(i / n)))).join('');
/** 兩頭尖、中間胖的一道浪。 */
const crest = (o, a, b, out, fat) => { const n = 28, pt = (i, k) => xy(at(o, a + ((b - a) * i) / n, out - k * fat * Math.sin((i / n) * Math.PI))); return `M${pt(0, 0)}${Array.from({ length: n }, (_, i) => 'L' + pt(i + 1, 0)).join('')}${Array.from({ length: n }, (_, i) => 'L' + pt(n - 1 - i, 1)).join('')}Z`; };

export function surf(o) {
  const { u, n } = o, rnd = dice(31);
  return {
    // 沖上沙灘的水，前面一排白泡沫
    wash: () => { const edge = frill(o, 200, -20, n, 0.2 * u, 1.1 * u, 7), foam = frill(o, 200, -20, n, 0.2 * u, 1.1 * u, 7);
      return p(`M${edge}${back(o, 200, -20, 4 * u)}Z`, '#9de3ee', 'opacity=".88"') + p(`M${foam}${back(o, 200, -20, 0.95 * u)}Z`, W, 'opacity=".96"')
        + Array.from({ length: n * 2 }, (_, i) => { const deg = 188 - (i + 0.2 + rnd() * 0.6) * (196 / (n * 2)), [x, y] = at(o, deg, (1.3 + rnd() * 1.7) * u * thin((i + 0.5) / (n * 2))); return c(+x.toFixed(1), +y.toFixed(1), +((0.16 + rnd() * 0.26) * u).toFixed(1), W, 'opacity=".9"'); }).join(''); },
    // 從左邊過來的浪
    breaker: () => p(crest(o, 238, 92, 5.6 * u, 2.5 * u), '#9de3ee', 'opacity=".9"') + p(crest(o, 232, 104, 5.8 * u, 1.5 * u), W) + p(crest(o, 216, 122, 9 * u, 1.1 * u), W, 'opacity=".6"') + p(crest(o, 40, 12, 5.6 * u, 0.5 * u), W, 'opacity=".4"'),
    // 往外散開的水波
    ring: () => { const e = (k, w, a) => { const [x, y] = [o.rx + k * u, o.ry + k * 0.72 * u]; return `<ellipse cx="${o.cx}" cy="${o.cy}" rx="${x.toFixed(1)}" ry="${y.toFixed(1)}" fill="none" stroke="#d4f6fb" stroke-width="${(w * u).toFixed(1)}" opacity="${a}"/>`; }; return e(4.4, 0.42, 0.95) + e(6.4, 0.28, 0.5); },
    // 打到的時候濺起來的水
    splash: () => [[214, 2.6, 1.1], [205, 5.6, 0.75], [196, 3, 1.6], [187, 7, 0.95], [179, 3.8, 1.3], [170, 6.6, 0.8], [161, 3, 1.5], [151, 5, 0.85], [141, 2, 1.1]].map(([deg, up, s]) => { const [x, y] = at(o, deg, 0.6 * u); return p(`M${xy([x, y - (up + s * 1.9) * u])}q${xy([s * 0.95 * u, s * 1.25 * u])} ${xy([s * 0.7 * u, s * 1.9 * u])}a${xy([s * 0.74 * u, s * 0.74 * u])} 0 1 1 ${xy([-s * 1.4 * u, 0])}q${xy([-s * 0.25 * u, -s * 0.65 * u])} ${xy([s * 0.7 * u, -s * 1.9 * u])}Z`, W, 'opacity=".95"'); }).join(''),
  };
}
/** 知識島和我的島。box 比島大一圈，浪才有地方來；styles.css 的 .shoal 用同一個比例。 */
export const ISLE = { cx: 100, cy: 118.4, rx: 92.5, ry: 26.4, u: 2.6, n: 15, box: '-26 72 252 100' };
export const MINE = { cx: 300, cy: 284, rx: 270, ry: 134, u: 6.4, n: 21, box: '-60 100 720 380' };
