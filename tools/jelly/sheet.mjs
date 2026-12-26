// 把畫好的圖排在一起看：node tools/jelly/sheet.mjs <輸出.html> <寬> <底色> 名字…（data/ 底下的路徑，可以用開頭比對）
import { readdirSync, writeFileSync } from 'node:fs';
const [out, width, back, ...want] = process.argv.slice(2), D = new URL('../../data/', import.meta.url).pathname;
const all = ['play', 'isles'].flatMap((d) => readdirSync(D + d).filter((f) => f.endsWith('.svg')).map((f) => `${d}/${f.slice(0, -4)}`));
const list = want.flatMap((w) => all.filter((f) => new RegExp('^' + w + '$').test(f)));
writeFileSync(out, `<!DOCTYPE html><meta charset="utf-8"><style>body{margin:0;padding:6px;display:flex;flex-wrap:wrap;gap:6px;background:${back};font:12px sans-serif}div{width:${width}px;text-align:center}img{width:100%;display:block}</style>${list.map((f) => `<div><img src="${D}${f}.svg">${f.split('/')[1]}</div>`).join('')}`);
