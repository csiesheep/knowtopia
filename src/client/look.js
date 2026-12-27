// 每個人自己的設定，只存在這台裝置：big 首頁用大島、calm 不要動畫、nopets 不要小動物和貼紙。沒設過的，手機和平板用大島，電腦用小島，其他都關著（html.js 先寫好 look-big，電腦由 first.js 拿掉）。
// 寫成 <html> 的 class（look-big…），畫面出來之前 first.js 就先加好，不會閃一下。
import * as disk from './disk.js';

const LOOKS = ['big', 'calm', 'nopets'], reduce = matchMedia('(prefers-reduced-motion:reduce)'), desk = matchMedia('(min-width:1001px)');
export const on = (look) => (disk.get(look) ?? (look === 'big' && !desk.matches ? '1' : '')) === '1';
export const apply = () => LOOKS.forEach((x) => document.documentElement.classList.toggle('look-' + x, on(x)));
desk.addEventListener?.('change', apply); // 視窗拉大拉小、平板轉方向
export function set(look, yes) { disk.put(look, yes ? '1' : ''); apply(); }
/** 裝置本身要求少動畫，或自己在設定裡關掉。 */
export const still = { get matches() { return reduce.matches || on('calm'); }, get device() { return reduce.matches; } };
