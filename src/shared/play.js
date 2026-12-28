// 貼紙、小動物和「我的島」的規則。只算資料，不碰畫面。每個動作直接改 s，回傳發生了什麼事（news）給畫面說。
// 給小朋友的原則：鼓勵去看站，不是鼓勵一直點；不會餓、不會生病、不用連續來；一天有上限。
// 不抽獎：去哪座島就撿到哪座島的東西，還沒有的也看得到、寫著怎麼拿。
export const STAY = 60e3;         // 在作者的網站待這麼久再回來，才有小魚
export const LONG = 5 * 60e3;     // 「認真看」
export const AWAY = 3 * 3600e3;   // 離開更久就不知道是不是真的在看，只給小魚
export const ROOM = 5;            // 島上最多擺幾樣東西，其他的收在箱子裡
export const DAILY = 5, FINDS = 1; // 一天最多幾條小魚、得到幾樣東西（長大的禮物也算）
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
export const PETS = { turtle: '海龜', penguin: '企鵝', seal: '海豹', octopus: '章魚', fox: '小狐狸', owl: '貓頭鷹',
  cat: '小貓', dog: '小狗', panda: '熊貓', dino: '恐龍', unicorn: '獨角獸', robot: '機器人', alien: '外星人' };
export const TRAITS = ['好奇的', '愛吃的', '愛睡覺的', '愛講話的', '害羞的']; // 孵出來的時候決定
export const GROUNDS = { grass: '草地', sand: '沙灘', snow: '雪地', sakura: '櫻花', candy: '糖果' };
/** 帽子：[名字, 要幾張貼紙]。船長帽要牠自己當上船長。長大才戴得住。 */
export const HATS = { flower: ['花圈', 3], bow: ['蝴蝶結', 5], straw: ['草帽', 7], party: ['派對帽', 9], crown: ['皇冠', 12], captain: ['船長帽', 0] };
/** 島上的東西：[名字, 在哪座島撿到（空的是海上漂來的）, 寬度佔島的 %, 摸它的時候小動物說的話]。圖是 data/play/t-*.svg。 */
export const THINGS = {
  palm: ['椰子樹', '', 21, '椰子會浮在海上，漂到別的島長大。'],
  flowers: ['花圃', '', 17, '蜜蜂來採蜜，也幫花傳花粉。'],
  lantern: ['燈籠', 'chinese', 16, '元宵節，大家提燈籠、猜燈謎。'],
  brush: ['毛筆架', 'chinese', 17, '毛筆的筆頭，很多是用動物的毛做的。'],
  pavilion: ['亭子', 'chinese', 26, '亭子沒有牆，走累了進去坐一下。'],
  blocks: ['字母積木', 'english', 16, 'A、B、C 是前三個，英文字母一共有 26 個。'],
  booth: ['電話亭', 'english', 19, '紅色的電話亭，是從英國來的。'],
  bus: ['雙層巴士', 'english', 24, '倫敦很多公車有兩層，坐上面看得遠。'],
  scope: ['望遠鏡', 'science', 17, '用望遠鏡看月亮，看得到一個一個的坑。'],
  planet: ['土星燈', 'science', 17, '土星的環，是很多很多冰塊和石頭。'],
  rocket: ['火箭', 'science', 20, '火箭往下噴氣，自己就往上飛。'],
  sign: ['路標', 'travel', 16, '不知道往哪走，先找路標。'],
  tent: ['帳篷', 'travel', 24, '帳篷要搭在平平的地方。'],
  balloon: ['熱氣球', 'travel', 23, '熱的空氣比較輕，所以熱氣球會往上飄。'],
  moon: ['月亮燈', 'fortune', 16, '月亮自己不發光，是太陽照亮它的。'],
  crystal: ['水晶球', 'fortune', 15, '從水晶球看出去，東西會上下顛倒。'],
  cat: ['招財貓', 'fortune', 16, '招財貓是從日本來的。'],
  hoop: ['籃球架', 'sports', 20, '最早的籃框，是裝桃子的籃子。'],
  trophy: ['獎盃', 'sports', 16, '古代奧運的冠軍，戴的是橄欖葉做的頭冠。'],
  dumbbell: ['啞鈴', 'sports', 17, '練完要好好休息，肌肉才會變壯。'],
  abacus: ['算盤', 'math', 21, '算盤上面的珠子，一顆代表五。'],
  dice: ['骰子', 'math', 14, '骰子相對的兩面，加起來都是 7。'],
  cube: ['魔術方塊', 'math', 15, '魔術方塊的每一面，都有九格。'],
  sunflower: ['向日葵', 'nature', 16, '向日葵的一朵花，其實是很多朵小花。'],
  hive: ['蜂窩', 'nature', 17, '蜂窩的格子是六角形，省材料又堅固。'],
  birdhouse: ['鳥屋', 'nature', 17, '小鳥的骨頭有些是空心的，身體很輕。'],
  computer: ['電腦', 'code', 20, '電腦把所有東西，都記成 0 和 1。'],
  arcade: ['遊戲機', 'code', 18, '遊戲也是一行一行程式寫出來的。'],
  signal: ['紅綠燈', 'code', 14, '紅綠燈會照著寫好的順序換顏色。'],
  pineapple: ['鳳梨', 'taiwanese', 15, '鳳梨的台語，聽起來像「旺來」。'],
  tote: ['茄芷袋', 'taiwanese', 17, '茄芷袋以前是用草編的，拿來買菜。'],
  top: ['陀螺', 'taiwanese', 15, '陀螺的台語叫「干樂」。'],
  urn: ['陶罐', 'history', 17, '很久很久以前，人就會用泥土燒罐子了。'],
  hourglass: ['沙漏', 'history', 16, '還沒有時鐘的時候，有人用沙漏算時間。'],
  pyramid: ['金字塔', 'history', 24, '金字塔是用很多很多大石頭疊起來的。'],
  globe: ['地球儀', 'geography', 17, '地球儀是斜的，因為地球也斜斜地轉。'],
  compass: ['指南針', 'geography', 16, '指南針的針，一頭指北，一頭指南。'],
  volcano: ['小火山', 'geography', 24, '岩漿冷掉以後，會變成石頭。'],
  drum: ['小鼓', 'music', 18, '鼓皮繃得越緊，聲音越高。'],
  piano: ['鋼琴', 'music', 22, '一般的鋼琴，有 88 個琴鍵。'],
  guitar: ['吉他', 'music', 17, '吉他的弦，越細的聲音越高。'],
  easel: ['畫架', 'art', 20, '藍色加黃色，會變成綠色。'],
  palette: ['調色盤', 'art', 19, '紅色加黃色，會變成橘色。'],
  crayons: ['蠟筆', 'art', 17, '蠟筆是用蠟和顏料做的。'],
  cake: ['蛋糕', 'cooking', 19, '蛋打出很多小泡泡，蛋糕才會蓬。'],
  pot: ['湯鍋', 'cooking', 19, '蓋上鍋蓋，水比較快滾。'],
  toaster: ['烤麵包機', 'cooking', 19, '麵包烤過，會變香也變脆。'],
  apple: ['大蘋果', 'health', 16, '蘋果切開會變黃，是碰到空氣的關係。'],
  toothbrush: ['牙刷杯', 'health', 14, '睡覺前，一定要刷牙。'],
  tub: ['泡泡浴缸', 'health', 21, '用肥皂洗手，要搓 20 秒。'],
  safe: ['保險箱', 'money', 18, '錢存在銀行，會多出一點利息。'],
  piggy: ['小豬撲滿', 'money', 17, '每次存一點點，慢慢就會變很多。'],
  stall: ['小攤子', 'money', 22, '賣東西的錢，扣掉買材料的錢，才是賺到的。'],
  koi: ['鯉魚旗', 'japanese', 20, '日本人五月掛鯉魚旗，祝小朋友平安長大。'],
  torii: ['鳥居', 'japanese', 21, '在日本，走過鳥居就是神社。'],
  dango: ['三色糰子', 'japanese', 15, '日本人賞櫻花的時候，常吃三色糰子。'],
  shelf: ['書櫃', 'reading', 20, '圖書館的書有編號，照編號就找得到。'],
  chair: ['看書沙發', 'reading', 20, '看書要有夠亮的燈，眼睛才不會累。'],
  books: ['一疊書', 'reading', 18, '以前的書，要一個字一個字用手抄。'],
  jigsaw: ['拼圖', 'puzzle', 17, '拼圖先找有直邊的，從外框開始拼。'],
  maze: ['小迷宮', 'puzzle', 21, '走迷宮，從終點往回找也可以。'],
  chest: ['寶箱', 'puzzle', 19, '密碼越長，就越難猜到。'],
  yarn: ['毛線球', 'craft', 17, '很多毛線，是用綿羊的毛做的。'],
  sewing: ['縫紉機', 'craft', 20, '縫紉機用上下兩條線，把布縫起來。'],
  crane: ['紙鶴', 'craft', 17, '一張正方形的紙，就能摺一隻紙鶴。'],
  parasol: ['陽傘', '', 21, '太陽很大，躲到傘下面吧。'],
  lamp: ['路燈', '', 16, '天黑了，路燈就會亮。'],
  swing: ['鞦韆', '', 21, '鞦韆盪高盪低，來回的時間都差不多。'],
  pond: ['小池塘', '', 24, '鴨子的羽毛有油，不容易濕。'],
  castle: ['沙堡', '', 21, '沙子加一點水，才黏得起來。'],
  mushroom: ['蘑菇屋', '', 21, '蘑菇不是植物，是真菌。'],
  fire: ['營火', '', 15, '點營火，要有大人在旁邊。'],
  snowman: ['雪人', '', 17, '雪花大多有六個角。'],
};

const none = () => ({ n: '', g: 'grass', put: [] });
/** got 貼紙、have 東西（都記哪天拿到）；gifts 還沒打開的；found 今天撿了幾樣；home 島：n 名字、g 地面、put [東西, x, y, 轉向]。
 *  pets：k 哪一隻、n 名字、f 吃了幾條、t 個性、h 帽子、d 孵出來／長大／當船長的日子。 */
export const blank = () => ({ got: {}, have: {}, gifts: [], fish: 0, days: 0, day: '', today: 0, found: 0, egg: 0, pets: [], home: none() });
const DAY = /^\d{4}-\d\d-\d\d$/, ZERO = Date.UTC(2026, 0, 1);
const count = (n, max = 9999) => (Number.isInteger(n) && n > 0 ? Math.min(n, max) : 0);
const date = (v) => (DAY.test(v) ? v : Number.isInteger(v) && v >= 0 && v < 36500 ? new Date(ZERO + v * 864e5).toISOString().slice(0, 10) : ''); // 備份裡的日子寫成第幾天，比較短
const dates = (o, ok) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([id]) => ok(id)).slice(0, 90).map(([id, d]) => [id, date(d)]).filter(([, d]) => d));
export const shortName = (t) => [...String(t ?? '').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('');
const list = (v) => (Array.isArray(v) ? v : []);
/** 存起來的東西可能壞掉或被改過：只留看得懂的。 */
export function clean(v) {
  const s = blank();
  if (!v || typeof v !== 'object') return s;
  s.got = dates(v.got, (id) => /^[a-z-]{2,24}$/.test(id)); s.have = dates(v.have, (id) => Object.hasOwn(THINGS, id));
  s.gifts = [...new Set(list(v.gifts))].filter((id) => Object.hasOwn(s.have, id));
  Object.assign(s, { fish: count(v.fish), days: count(v.days), day: date(v.day), today: count(v.today, DAILY), found: count(v.found, FINDS), egg: v.egg ? 1 : 0 });
  for (const x of list(v.pets)) {
    const p = Array.isArray(x) ? { k: x[0], n: x[1], f: x[2], t: x[3], h: x[4], d: x[5] } : x;
    if (!p || !Object.hasOwn(PETS, p.k) || s.pets.some((x) => x.k === p.k)) continue;
    s.pets.push({ k: p.k, n: shortName(p.n), f: count(p.f, CAPTAIN), t: count(p.t, TRAITS.length - 1), h: Object.hasOwn(HATS, p.h) ? p.h : '', d: [0, 1, 2].map((i) => date(list(p.d)[i])) });
  }
  const home = v.home && typeof v.home === 'object' ? v.home : {};
  s.home.n = shortName(home.n); if (Object.hasOwn(GROUNDS, home.g)) s.home.g = home.g;
  for (const x of list(home.put)) if (Array.isArray(x) && Object.hasOwn(s.have, x[0]) && !s.gifts.includes(x[0]) && !s.home.put.some((y) => y[0] === x[0])) s.home.put.push([x[0], ...inside(Number(x[1]) || 50, Number(x[2]) || 44), x[3] ? 1 : 0]);
  s.home.put = s.home.put.slice(-ROOM); // 以前擺得比較多的，留最近擺的，其他收回箱子
  return s;
}
/** 瀏覽器清掉資料後，把備份補回來。now：這台現在的；old：備份。 */
export function merge(now, old) {
  const bigger = (a, b) => (!b || (a.d[0] && (!b.d[0] || a.f > b.f)) ? a : b), extra = now.pets.filter((p) => !old.pets.some((x) => x.k === p.k)), egg = extra.some((p) => !p.d[0]);
  const pets = [...old.pets.map((p) => bigger(p, now.pets.find((x) => x.k === p.k))).filter((p) => p.d[0] || !egg), ...extra]; // 兩邊都有蛋就留剛挑的
  const same = old.day === now.day, mine = old.pets.length ? old : now, have = { ...now.have, ...old.have }, put = mine.home.put;
  return { got: { ...now.got, ...old.got }, have, gifts: Object.keys(have).filter((id) => (now.gifts.includes(id) || old.gifts.includes(id)) && !put.some((x) => x[0] === id)),
    fish: Math.max(now.fish, old.fish), days: same ? Math.max(now.days, old.days) : now.days + old.days, day: now.day, today: same ? Math.max(now.today, old.today) : now.today, found: same ? Math.max(now.found, old.found) : now.found,
    egg: now.egg || old.egg, pets, home: mine.home };
}

/** 補回來，並補發「三天都來」：每週來一次的人，資料每次都被清掉，天數要接著算。 */
export function restore(s, old, day) { Object.assign(s, merge(s, old)); return s.days >= 3 ? earn(s, 'sun', day) : []; }

/** 島上的那隻：最近挑的、剛孵出來的，或從圖鑑叫來的。一次只有一隻，其他的在圖鑑裡。 */
export const pet = (s) => s.pets.at(-1);
/** 還沒孵出來的蛋，最多一顆。 */
export const eggOf = (s) => s.pets.find((p) => !p.d[0]);
/** 吃不吃得下：蛋不吃，當船長就飽了。 */
export const hungry = (p) => !!p?.d[0] && p.f < CAPTAIN;
export const stage = (p) => (!p.d[0] ? 'egg' : p.f < BIG ? 'baby' : p.f < CAPTAIN ? 'big' : 'captain');
export const nameOf = (p) => p.n || PETS[p.k];
/** 換 k 來島上，原本那隻回圖鑑。 */
export function call(s, k) {
  const p = s.pets.find((x) => x.k === k);
  if (p) s.pets = [...s.pets.filter((x) => x !== p), p];
  return [];
}
/** 還有沒有蛋可以挑。什麼時候都可以挑：孵出來的會留在島上，還沒孵的蛋就換掉。 */
export const canAdopt = (s) => s.pets.length < Object.keys(PETS).length;
/** 島面是橢圓形的，東西不會掉進海裡。x、y 是佔島的 %。 */
export function inside(x, y) {
  const a = (x - 50) / 37, b = (y - 44) / 32, r = Math.max(1, Math.hypot(a, b));
  return [Math.round(50 + (37 * a) / r), Math.round(44 + (32 * b) / r)];
}
/** 離別的東西最遠的空位。 */
export function spot(s, busy = []) {
  const all = [...s.home.put.map(([, x, y]) => [x, y]), ...busy]; let best = [50, 44], far = -1;
  for (const y of [58, 44, 30, 66, 22]) for (const x of [50, 34, 66, 24, 76]) {
    const [a, b] = inside(x, y), d = Math.min(99, ...all.map(([p, q]) => Math.hypot(a - p, (b - q) * .55)));
    if (d > far) { far = d; best = [a, b]; }
  }
  return best;
}
/** 下一樣會撿到什麼：先是那座島的，都有了就是海上漂來的。 */
export const next = (s, isle) => { const ids = Object.keys(THINGS).filter((id) => !Object.hasOwn(s.have, id)); return ids.find((id) => isle && THINGS[id][1] === isle) || ids.find((id) => !THINGS[id][1]); };
function give(s, isle, day) {
  const id = s.found < FINDS && next(s, isle);
  if (!id) return [];
  s.found++; s.have[id] = day; s.gifts.push(id);
  return [{ found: id }];
}

export function earn(s, id, day) {
  if (s.got[id]) return [];
  s.got[id] = day;
  return [{ sticker: id }];
}
/** 今天來了。 */
export function come(s, day) {
  if (s.day === day) return [];
  s.day = day; s.days++; s.today = 0; s.found = 0;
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
/** 從作者的網站回來。ms：離開多久；isle：去了哪座島；r：0 到 1，決定個性。 */
export function back(s, { ms, isle }, day, r = 0) {
  if (!(ms >= STAY)) return [];
  const news = ms >= LONG && ms <= AWAY ? earn(s, 'lens', day) : [], egg = eggOf(s);
  if (!s.pets.length) { if (!s.egg) { s.egg = 1; news.push({ egg: true }); } return news; }
  if (egg) { egg.d[0] = day; egg.t = Math.floor(r * TRAITS.length); call(s, egg.k); news.push({ hatched: egg.k }); }
  if (s.today < DAILY) { s.today++; s.fish++; news.push({ fish: 1 }); }
  news.push(...give(s, isle, day).map((x) => ({ ...x, isle })));
  return news;
}
/** 挑一顆蛋。上一顆還沒孵出來，就換成這顆。 */
export function adopt(s, k, day) {
  if (!Object.hasOwn(PETS, k) || s.pets.some((p) => p.k === k)) return [];
  if (!s.pets.length && !s.have.palm) { s.have.palm = day; s.home.put.push(['palm', 24, 34, 0]); } // 島上本來就有一棵
  s.pets = s.pets.filter((p) => p.d[0]);
  s.pets.push({ k, n: '', f: 0, t: 0, h: '', d: ['', '', ''] });
  return [{ adopted: k }];
}
/** 餵島上那隻一條。 */
export function feed(s, day) {
  const p = pet(s);
  if (!hungry(p) || !s.fish) return [];
  s.fish--; p.f++;
  if (p.f === BIG) { p.d[1] = day; return [{ ate: true, grew: 'big' }, ...give(s, '', day), ...earn(s, 'paw', day)]; }
  if (p.f === CAPTAIN) { p.d[2] = day; p.h = 'captain'; return [{ ate: true, grew: 'captain' }, ...give(s, '', day)]; }
  return [{ ate: true }];
}
export const rename = (s, k, text) => { const p = s.pets.find((x) => x.k === k); if (p) p.n = shortName(text); return []; };
export const canWear = (s, p, hat) => p.f >= BIG && (hat === 'captain' ? stage(p) === 'captain' : Object.keys(s.got).length >= HATS[hat][1]);
export function wear(s, k, hat) {
  const p = s.pets.find((x) => x.k === k);
  if (p && (!hat || (Object.hasOwn(HATS, hat) && canWear(s, p, hat)))) p.h = hat;
  return [];
}
// ---- 佈置 ----
export const nameHome = (s, text) => { s.home.n = shortName(text); return []; };
export const ground = (s, g) => { if (Object.hasOwn(GROUNDS, g)) s.home.g = g; return []; };
export const full = (s) => s.home.put.length >= ROOM;
/** 擺一樣東西，或把它移到別的地方；擺滿了就不能再多。turn：要不要轉向。 */
export function place(s, id, x, y, turn = false) {
  if (!Object.hasOwn(s.have, id) || s.gifts.includes(id)) return [];
  const old = s.home.put.find((p) => p[0] === id), at = inside(x, y);
  if (old) old.splice(1, 3, ...at, turn ? 1 - old[3] : old[3]); else if (!full(s)) s.home.put.push([id, ...at, 0]);
  return [];
}
export const stow = (s, id) => { s.home.put = s.home.put.filter((p) => p[0] !== id); return []; };
/** 把島上的 old 收起來，同一個地方換成 id。 */
export function swap(s, old, id) {
  const one = s.home.put.find((p) => p[0] === old);
  if (!one || !Object.hasOwn(s.have, id) || s.gifts.includes(id) || s.home.put.some((p) => p[0] === id)) return [];
  one[0] = id; one[3] = 0;
  return [];
}
/** 打開一個禮物，直接擺在島上；擺滿了就先收進箱子。 */
export function unwrap(s, busy) {
  const id = s.gifts.shift();
  if (!id) return [];
  if (full(s)) return [{ opened: id, kept: true }];
  s.home.put.push([id, ...spot(s, busy), 0]);
  return [{ opened: id }];
}
/** 給統計用的一行：養過哪幾種、島上那隻多大、擺了什麼，例如 p:fox+s:baby+t:palm。沒有名字和位置。還沒挑蛋是空的。 */
export const sketch = (s) => (s.pets.length ? [...s.pets.map((p) => 'p:' + p.k), 's:' + stage(pet(s)), ...s.home.put.map(([id]) => 't:' + id)].join('+') : '');
const KNOWN = { p: PETS, s: { egg: 1, baby: 1, big: 1, captain: 1 }, t: THINGS };
/** 別人送來的那一行，每一段都要認得。 */
export function isSketch(text) {
  if (typeof text !== 'string' || text.length > 400) return false;
  const all = text.split('+');
  return new Set(all).size === all.length && all.every((x) => { const [k, id, more] = x.split(':'); return more === undefined && Object.hasOwn(KNOWN, k) && Object.hasOwn(KNOWN[k], id); });
}
/** 日記：從每樣東西的日子排出來，新的在前面。 */
export function diary(s) {
  const all = Object.entries(s.have).filter(([id]) => !s.gifts.includes(id)).map(([id, d]) => ({ d, thing: id, isle: THINGS[id][1] }));
  for (const p of s.pets) p.d.forEach((d, i) => { if (d) all.push({ d, pet: p.k, what: ['born', 'big', 'captain'][i] }); });
  const order = ['captain', 'big', undefined, 'born'];
  return all.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : order.indexOf(a.what) - order.indexOf(b.what)));
}

/** 備份放在 cookie 裡，只能用這些字，而且要短。 */
export const pack = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({ ...s, pets: s.pets.map((p) => [p.k, p.n, p.f, p.t, p.h, p.d]) }, (k, v) => (DAY.test(v) ? (Date.parse(v) - ZERO) / 864e5 : v))))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function unpack(text) {
  try { return clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))))); } catch { return null; }
}
