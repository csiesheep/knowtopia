// 每個人自己的設定，只存在這台裝置：big 首頁用大島、calm 不要動畫、nopets 不要小動物和貼紙。沒設過的，只有大島是開著的（html.js 也先寫好 look-big）。
// 寫成 <html> 的 class（look-big…），畫面出來之前 first.js 就先加好，不會閃一下。
import * as disk from './disk.js';

const LOOKS = ['big', 'calm', 'nopets'], reduce = matchMedia('(prefers-reduced-motion:reduce)');
export const on = (look) => (disk.get(look) ?? (look === 'big' ? '1' : '')) === '1';
export const apply = () => LOOKS.forEach((x) => document.documentElement.classList.toggle('look-' + x, on(x)));
export function set(look, yes) { disk.put(look, yes ? '1' : ''); apply(); }
/** 裝置本身要求少動畫，或自己在設定裡關掉。 */
export const still = { get matches() { return reduce.matches || on('calm'); }, get device() { return reduce.matches; } };
