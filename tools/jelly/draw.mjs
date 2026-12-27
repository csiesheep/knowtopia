// 重畫網站的圖：node tools/jelly/draw.mjs。寫到 data/play、data/isles 和 assets/icon.svg；要改圖就改這個資料夾，不要直接改 SVG。
import { writeFileSync } from 'node:fs';
import { start, svg } from './lib.mjs';
import * as pets from './pets.mjs';
import * as things from './things.mjs';
import { ISLES } from './isles.mjs';
import { SKY } from './sky.mjs';
import { ISLE, MINE, surf } from './surf.mjs';
import { icon } from './icon.mjs';

const DATA = new URL('../../data/', import.meta.url).pathname;
let count = 0;
const save = (where, name, box, make) => { start((where === 'isles' ? 'i-' : '') + name); writeFileSync(`${DATA}${where}/${name}.svg`, svg(box, make())); count++; };

for (const k of Object.keys(pets.PETS)) {
  for (const mood of ['', 'glad', 'nap']) {
    const tail = mood && '-' + mood;
    save('play', `${k}-big${tail}`, pets.BOX, () => pets.fit(pets.big(k, { mood, both: true })));
    save('play', `${k}-baby${tail}`, pets.BOX, () => pets.fit(pets.baby(k, { mood })));
  }
  save('play', `${k}-big-bare`, pets.BOX, () => pets.fit(pets.big(k, { bare: true })));
  save('play', `egg-${k}`, pets.BOX, () => pets.egg(k));
  save('play', `${k}-aboard`, '14 10 92 100', () => pets.aboard(k));
}
const each = (o, f) => Object.entries(o).forEach(([k, make]) => f(k, make));
each(things.HATS, (k, make) => { save('play', 'hat-' + k, pets.BOX, () => pets.fit(make())); save('play', 'icon-' + k, '18 -18 84 70', () => pets.fit(make())); });
each(things.THINGS, (k, make) => save('play', 't-' + k, '0 0 120 114', () => `<g transform="translate(4 4.1) scale(.7)">${make()}</g>`));
each(things.GROUNDS, (k, make) => save('play', 'g-' + k, '-4 120 608 326', make));
each(things.STICKERS, (k, make) => save('play', 'sticker-' + k, '4 4 112 116', make));
save('play', 'fish', '0 -2 70 38', things.fish); save('play', 'ball', '0 0 60 60', things.beach);
save('play', 'gift', '0 0 120 114', () => `<g transform="translate(4 4.1) scale(.7)">${things.gift()}</g>`);
each(SKY, (k, [box, make]) => save('play', k, box, make));
each(ISLES, (k, make) => save('isles', k, '-6 0 212 159', make));
for (const [name, o] of [['surf', ISLE], ['mine', MINE]]) each(surf(o), (k, make) => save('play', `${name}-${k}`, o.box, make));
writeFileSync(new URL('../../assets/icon.svg', import.meta.url), svg('0 0 64 64', icon())); count++;
console.log(`畫好 ${count} 張`);
