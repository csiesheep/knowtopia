// 我的島上空：白天、傍晚、晚上，天氣，和今晚的月亮。只看這台裝置的日期和時間，不問人在哪裡，也不用上網。
/** 晚上小動物睡覺。 */
export const light = (d) => { const h = d.getHours(); return h >= 21 || h < 6 ? 'night' : h >= 17 ? 'dusk' : 'day'; };

const roll = (text) => { let n = 2166136261; for (const x of text) n = Math.imul(n ^ x.charCodeAt(0), 16777619); n = Math.imul(n ^ (n >>> 15), 2246822507); return ((n ^ (n >>> 13)) >>> 0) / 2 ** 32; }; // 同一段文字，永遠同一個 0–1 的數
const SPAN = 3; // 三個小時換一次天氣
function plain(d) {
  const id = [d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(d.getHours() / SPAN)].join('-'), r = roll(id);
  return r < 0.24 ? ([11, 0, 1].includes(d.getMonth()) && roll('s' + id) < 0.7 ? 'snow' : 'rain') : r < 0.44 ? 'cloud' : 'sun';
}
/** 'sun' | 'cloud' | 'rain' | 'rainbow' | 'snow'。雪只在冬天；雨停了，天還亮著，就有彩虹。 */
export function weather(d) {
  const now = plain(d), before = new Date(d); before.setHours(d.getHours() - SPAN);
  const fresh = (d.getHours() % SPAN) * 60 + d.getMinutes() < 100;
  return (now === 'sun' || now === 'cloud') && fresh && light(d) !== 'night' && d.getHours() < 18 && plain(before) === 'rain' ? 'rainbow' : now;
}

const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14), MONTH = 29.530588853 * 864e5;
export const PHASES = ['新月', '眉月', '上弦月', '盈凸月', '滿月', '虧凸月', '下弦月', '殘月'];
/** 真的月亮：turn 0 是新月、0.5 是滿月。 */
export function moon(d) {
  const turn = (((d - NEW_MOON) / MONTH) % 1 + 1) % 1;
  return { turn, name: PHASES[Math.round(turn * 8) % 8] };
}
