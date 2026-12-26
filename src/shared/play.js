// 貼紙和小動物的規則。只算資料，不碰畫面。每個動作直接改 s，回傳發生了什麼事（news）給畫面說。
// 給小朋友的原則：鼓勵去看站，不是鼓勵一直點；不會餓、不會生病、不用連續來；一天有上限。
export const STAY = 60e3;         // 在作者的網站待這麼久再回來，才有小魚
export const LONG = 5 * 60e3;     // 「認真看」
export const AWAY = 3 * 3600e3;   // 離開更久就不知道是不是真的在看，只給小魚
export const DAILY = 5;           // 一天最多幾條小魚
export const BIG = 5, CAPTAIN = 15; // 吃到幾條會長大、會當船長
export const NAME_MAX = 8;

export const STICKERS = [
  { id: 'boat', name: '出海了', how: '打開第一個站' },
  { id: 'wheel', name: '小船長', how: '去過 3 座島' },
  { id: 'compass', name: '環遊群島', how: '去過每一座島' },
  { id: 'lens', name: '認真看', how: '一個站看了 5 分鐘' },
  { id: 'shell', name: '老朋友', how: '同一個站去過 3 天' },
  { id: 'sun', name: '三天都來', how: '來過 3 天，不用連續' },
  { id: 'chest', name: '收藏家', how: '存了 5 個書籤' },
  { id: 'scope', name: '問個不停', how: '搜尋過 5 種東西' },
  { id: 'map', name: '島主', how: '排過自己的島' },
  { id: 'paw', name: '好朋友', how: '把小動物養大' },
  { id: 'flag', name: '發現新島', how: '推薦的站上架了' },
];
export const isleSticker = (i) => ({ id: 'i-' + i.slug, name: `${i.name}島`, how: `打開${i.name}島的一個站` });
export const PETS = { turtle: '海龜', penguin: '企鵝', seal: '海豹', octopus: '章魚', fox: '小狐狸', owl: '貓頭鷹' };

export const blank = () => ({ got: {}, fish: 0, days: 0, day: '', today: 0, egg: 0, pets: [] });
const count = (n, max = 9999) => (Number.isInteger(n) && n > 0 ? Math.min(n, max) : 0);
const shortName = (t) => [...String(t ?? '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('');
/** 存起來的東西可能壞掉或被改過：只留看得懂的。 */
export function clean(v) {
  const s = blank();
  if (!v || typeof v !== 'object') return s;
  for (const [id, day] of Object.entries(v.got || {}).slice(0, 80)) if (/^[a-z-]{2,24}$/.test(id) && /^\d{4}-\d\d-\d\d$/.test(day)) s.got[id] = day;
  Object.assign(s, { fish: count(v.fish), days: count(v.days), day: /^\d{4}-\d\d-\d\d$/.test(v.day) ? v.day : '', today: count(v.today, DAILY), egg: v.egg ? 1 : 0 });
  for (const p of Array.isArray(v.pets) ? v.pets : []) if (p && Object.hasOwn(PETS, p.k) && !s.pets.some((x) => x.k === p.k)) s.pets.push({ k: p.k, n: shortName(p.n), f: count(p.f, CAPTAIN), out: p.out ? 1 : 0 });
  return s;
}
/** 瀏覽器清掉資料後，把備份補回來。now：這台現在的；old：備份。 */
export function merge(now, old) {
  return { got: { ...now.got, ...old.got }, fish: Math.max(now.fish, old.fish), days: Math.max(now.days, old.days), day: now.day,
    today: old.day === now.day ? Math.max(now.today, old.today) : now.today, egg: now.egg || old.egg, pets: old.pets.length ? old.pets : now.pets };
}

export const pet = (s) => s.pets.at(-1);
export const stage = (p) => (!p.out ? 'egg' : p.f < BIG ? 'baby' : p.f < CAPTAIN ? 'big' : 'captain');
export const nameOf = (p) => p.n || PETS[p.k];
/** 可以挑新的蛋：還沒養過，或前一隻已經當船長了。 */
export const canAdopt = (s) => s.pets.length < Object.keys(PETS).length && (!s.pets.length || stage(pet(s)) === 'captain');

export function earn(s, id, day) {
  if (s.got[id]) return [];
  s.got[id] = day;
  return [{ sticker: id }];
}
/** 今天來了。 */
export function come(s, day) {
  if (s.day === day) return [];
  s.day = day; s.days++; s.today = 0;
  return s.days >= 3 ? earn(s, 'sun', day) : [];
}
/** 打開一個站。isle：在哪座島；days：這個站去過幾天；open：有站的島。 */
export function went(s, { isle, days }, open, day) {
  const news = [...earn(s, 'boat', day), ...earn(s, 'i-' + isle, day)], been = open.filter((i) => s.got['i-' + i]).length;
  if (been >= 3) news.push(...earn(s, 'wheel', day));
  if (been === open.length) news.push(...earn(s, 'compass', day));
  if (days >= 3) news.push(...earn(s, 'shell', day));
  return news;
}
/** 從作者的網站回來。ms：離開多久。 */
export function back(s, ms, day) {
  if (!(ms >= STAY)) return [];
  const news = ms >= LONG && ms <= AWAY ? earn(s, 'lens', day) : [], p = pet(s);
  if (!p) { if (!s.egg) { s.egg = 1; news.push({ egg: true }); } return news; }
  if (!p.out) { p.out = 1; news.push({ hatched: p.k }); }
  if (s.today < DAILY) { s.today++; s.fish++; news.push({ fish: 1 }); }
  return news;
}
export function adopt(s, k) {
  if (!Object.hasOwn(PETS, k) || !canAdopt(s) || s.pets.some((p) => p.k === k)) return [];
  s.pets.push({ k, n: '', f: 0, out: 0 });
  return [{ adopted: k }];
}
export function feed(s, day) {
  const p = pet(s);
  if (!p?.out || !s.fish || p.f >= CAPTAIN) return [];
  s.fish--; p.f++;
  if (p.f === BIG) return [{ ate: true, grew: 'big' }, ...earn(s, 'paw', day)];
  return [{ ate: true, grew: p.f === CAPTAIN ? 'captain' : null }];
}
export const rename = (s, text) => { pet(s).n = shortName(text); return []; };

/** 備份放在 cookie 裡，只能用這些字。 */
export const pack = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(s)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function unpack(text) {
  try { return clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))))); } catch { return null; }
}
